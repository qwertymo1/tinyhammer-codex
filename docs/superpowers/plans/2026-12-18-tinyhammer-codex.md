# Tinyhammer Codex Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** An installable, offline phone app with the Tinyhammer rules, the Astartes roster, an army
builder with points and force-org checks, and a per-player battle tracker, deployed from a public
GitHub repo.

**Architecture:** Svelte 5 + TypeScript single-page app with a hash router and four tabs (Codex,
Muster, Battle, Settings). All rules and unit content lives in `data/` as Markdown and JSON, loaded
at build time with `import.meta.glob` and validated by zod in tests and at build. Pure domain
modules (`src/lib/domain/*`) hold points, force org and battle logic and are unit tested; Svelte
components only render and dispatch. State persists to `localStorage`.

**Tech Stack:** Node 24, Vite 6, Svelte 5 (runes), TypeScript, vite-plugin-pwa, zod, marked,
Vitest, Playwright (smoke e2e), GitHub Actions + GitHub Pages. Fonts self-hosted via @fontsource.

**Spec:** `docs/superpowers/specs/2026-12-18-tinyhammer-codex-design.md`

## Global Constraints

- Repo `qwertymo1/tinyhammer-codex`, public; app title "Tinyhammer Codex"; Vite `base: '/tinyhammer-codex/'`.
- No "Warhammer" in repo name, app name or manifest. No Games Workshop logos, art, fonts or trade dress.
- Core rules text from Core Rulebook v2 only; Astartes files from the zip. v2 wins on conflict.
- No rule text hard-coded in components: everything shown comes from `data/`.
- Where the source is unclear, show the source text plus an "Unclear in source" badge linking to the Questions page. Never invent a rule.
- Wargear swap cost = cost(new) − cost(replaced) (confirmed by GM). Twin-linked cost = `tlCost`, else floor(1.5 × cost).
- Force Org rules warn, never block. Wargear options guide, never enforce.
- Broken penalty: per marker (+1 Shattered marker once Shattered) SR +1, CR +1 (worse target), OS −1. Suppressed: per marker M −1, SR +1, CR +1. M and OS floor at 0.
- Every tracker change is one tap from the Battle screen.
- Works offline after first load on iOS Safari (home-screen) and Android Chrome. Touch targets ≥ 44 px.
- Source files (read-only, outside repo): `C:\Users\dwld1\AppData\Local\Temp\claude\s\359393831029\scratchpad\rules_src\Tinyhammer 40k Rules\` (zip extract), `C:\Users\dwld1\Downloads\Core-Rulebook-v2.docx`. Text dumps already exist in the scratchpad at `rules_txt\` and `core.txt`.

## Review Focus

1. **A friend's typo in a data file** (bad JSON, unknown weapon name, missing field): CI fails with the file name and field path, and no broken build is deployed. Test in Task 2.
2. **Saved army references a unit or weapon renamed/removed in a data update:** the army still opens, the unit shows "No longer in the codex" using its stored snapshot, and points still compute. Test in Task 5.
3. **Army edited while a game is in progress:** the game keeps using the army snapshot taken at game start. Test in Task 6.
4. **Wound taps past the limits:** wounds stay within 0..effective W; a unit whose models are all at 0 is marked Destroyed, and healing one model clears it. Test in Task 6.
5. **`localStorage` unavailable or full** (private mode, quota): the app keeps working in memory and shows a one-line warning; nothing throws. Test in Task 7.

---

### Task 1: Scaffold, CI and first deploy

**Files:**
- Create: `package.json`, `vite.config.ts`, `tsconfig.json`, `svelte.config.js`, `index.html`, `src/main.ts`, `src/App.svelte`, `src/lib/router.ts`, `src/lib/router.test.ts`, `.github/workflows/deploy.yml`, `.gitignore`, `README.md`, `public/icons/` (placeholder 192/512 PNG + maskable)

**Interfaces:**
- Produces: `type Route = { tab: 'codex'|'muster'|'battle'|'settings'; path: string[] }`, `parseRoute(hash: string): Route`, `href(tab: Route['tab'], ...path: string[]): string` in `src/lib/router.ts`. Empty/unknown hash → `{tab:'codex', path:[]}`.

- [ ] **Step 1:** `git init` in `C:\Users\dwld1\dev\tinyhammer-codex` (the spec and this plan already sit in `docs/`). Scaffold with `npm create vite@latest . -- --template svelte-ts`, add `vitest`, `vite-plugin-pwa`, `zod`, `marked`, `@playwright/test`. Scripts: `dev`, `build` (`vite build`), `test` (`vitest run`), `check` (`svelte-check`), `e2e` (`playwright test`).
- [ ] **Step 2: Write failing test** `src/lib/router.test.ts`:
  `parseRoute('')` → `{tab:'codex',path:[]}`; `parseRoute('#/muster/army/abc')` → `{tab:'muster',path:['army','abc']}`; `parseRoute('#/nonsense')` → codex; `href('battle','g1')` === `'#/battle/g1'`.
- [ ] **Step 3:** Run `npm test` → FAIL (module missing). Implement router. Run → PASS.
- [ ] **Step 4:** `App.svelte`: four placeholder tab views + bottom tab bar, listening to `hashchange`. PWA plugin: `registerType: 'autoUpdate'`, manifest name/short_name "Tinyhammer Codex"/"Codex", `display: 'standalone'`, `theme_color` `#0d0b0a`, `start_url: '/tinyhammer-codex/'`, workbox `globPatterns: ['**/*.{js,css,html,woff2,png,svg,json}']`.
- [ ] **Step 5:** `deploy.yml`: on push to `main` and `workflow_dispatch`; job `test` (npm ci, `npm run check`, `npm test`, `npm run build`), job `deploy` needs test, uses `actions/upload-pages-artifact` (path `dist`) + `actions/deploy-pages`. Permissions `pages: write`, `id-token: write`.
- [ ] **Step 6:** README: what the app is, the install-to-home-screen steps (iOS: Share → Add to Home Screen; Android: menu → Install app), and the "Editing rules" table (filled in Task 3/4; stub headings now).
- [ ] **Step 7:** Commit `"scaffold app, router, CI"`. `gh repo create qwertymo1/tinyhammer-codex --public --source . --push`. Enable Pages: `gh api -X POST repos/qwertymo1/tinyhammer-codex/pages -f build_type=workflow`. Watch `gh run watch` → success; `curl -sI https://qwertymo1.github.io/tinyhammer-codex/` → `200`.

### Task 2: Data types, schemas and loader

**Files:**
- Create: `src/lib/data/types.ts`, `src/lib/data/schemas.ts`, `src/lib/data/codex.ts`, `src/lib/data/validate.test.ts`, `data/.gitkeep`

**Interfaces:**
- Produces (`types.ts`):
  ```ts
  type Role = 'HQ'|'CMD'|'BTL'|'SPC'|'ADV';
  interface Stats { m:number; adv:number; sr:number; cr:number; sv:number; a:number; s:number; t:number; w:number; ld:number; cmd:number; int:number }
  // sr/cr/sv are target numbers (4 means 4+); a is the attack modifier (+1 → 1); m/adv inches
  interface ModelProfile extends Stats { name:string; min:number; max:number; pts:number; base?:string; variantOf?:string }
  interface Item { name:string; count:number }
  interface Upgrade { id:string; name:string; text:string; cost:number; per:'model'|'unit'; appliesTo?:string[]; mastery?:number }
  interface Ability { name:string; text:string; appliesTo?:string[] }
  interface Datasheet { id:string; name:string; role:Role; os:number; limit?:number; models:ModelProfile[]; composition:string;
    equipment:Record<string, Item[]>; options:{ text:string; appliesTo?:string[]; costNote?:string }[]; upgrades:Upgrade[];
    abilities:Ability[]; keywords:string[]; factionKeywords:string[]; lists:Record<string,string[]>;
    dedicatedTransports?:string[]; unclear?:string[] }
  type WeaponType = 'Melee'|'Pistol'|'Grenade'|'Rifle'|'Heavy'|'Ordnance';
  interface WeaponProfile { name:string; range:string; attacks:string; type:WeaponType; hit:number; ap:number; s:string; d:string; abilities:string[] }
  interface Weapon extends WeaponProfile { id:string; aliases?:string[]; cost:number|null; tlCost?:number|null; profiles?:WeaponProfile[]; note?:string }
  interface GlossaryEntry { id:string; name:string; kind:'weapon-rule'|'usr'|'weapon-type'|'unit-type'|'term'; text:string; match:string[] }
  interface Stratagem { id:string; name:string; cost:number; who:string; when:string; what:string; limit:string }
  interface ScoringButton { id:string; label:string; kind:'fixed'|'turnMinus1'|'dice'; value?:number; dice?:string; zeroOnTurn1?:boolean; endOfGame?:boolean }
  interface Mission { id:string; name:string; summary:string; scoring:ScoringButton[] }
  interface RulesSection { id:string; chapter:string; title:string; body:string }   // body is Markdown
  interface Codex { units:Record<string,Datasheet>; weapons:Weapon[]; glossary:GlossaryEntry[]; stratagems:Stratagem[];
    missions:Record<string,Mission>; woundChart:(number|null)[][]; rules:RulesSection[]; questions:string }
  ```
- Produces (`codex.ts`): `loadCodex(): Codex` (memoised; reads `/data/**` via `import.meta.glob(..., { eager: true })`, `?raw` for `.md`), `validateCodex(raw: RawFiles): { errors: string[] }` where each error is `"<file>: <path>: <message>"`, `splitSections(file: string, md: string): RulesSection[]` (one section per `## ` heading; chapter = file's `# ` title).

- [ ] **Step 1: Failing tests** in `validate.test.ts`:
  - `validateCodex` on a fixture unit missing `role` → errors contains `"data/units/x.json: role: Required"` (zod message).
  - fixture weapon with `hit: "abc"` → one error naming `data/weapons.json` and `[0].hit`.
  - `splitSections('data/rules/02-combat.md', '# Combat\n## Obscuring\ntext\n## Wound Chart\nmore')` → 2 sections, titles `Obscuring`, `Wound Chart`, chapter `Combat`, ids `02-combat/obscuring`, `02-combat/wound-chart`.
  - `validateCodex(<real files>)` → `errors` equal `[]` (passes trivially until data lands; it guards every later data edit).
- [ ] **Step 2:** Run → FAIL. Implement schemas mirroring the types (zod `.strict()` so misspelt keys are caught), loader, validator. Run → PASS.
- [ ] **Step 3:** Add a Vite plugin hook (in `vite.config.ts`, `buildStart`) that runs `validateCodex` and throws with all errors joined, so a bad data edit fails the Actions build before deploy.
- [ ] **Step 4:** Commit `"data schemas, loader, validation"`.

### Task 3: Rules content, glossary, wound chart, stratagems, mission

**Files:**
- Create: `data/rules/01-game-turn.md` … `data/rules/08-stratagems.md` (the v2 chapters 1–8, text as in v2, tables as Markdown tables), `data/rules/10-astartes.md` (And They Shall Know No Fear, Chapter Tactics, Special Issue Equipment, Specialist Ammunition, Armory sponson lists), `data/glossary.json`, `data/wound-chart.json`, `data/stratagems.json`, `data/missions/dawn-of-war.json`, `data/questions.md`, `src/lib/domain/rules.ts`, `src/lib/domain/rules.test.ts`
- Modify: `README.md` (Editing rules table: which file holds what)

**Interfaces:**
- Produces (`rules.ts`): `woundTarget(chart: (number|null)[][], s: number, t: number): number|null` (s,t 1–20; out of range clamps to 1/20; `null` = cannot wound); `findGlossary(text: string, glossary: GlossaryEntry[]): GlossaryEntry|undefined` (lower-case, strip parenthesised words, numbers, `+`, `D3/D6` dice terms, then match the longest entry whose `match` stem is a prefix); `scoreButton(btn: ScoringButton, turn: number, dice?: number): number`.

- [ ] **Step 1:** Write the data files from `core.txt` (v2) and the Astartes `.txt` dumps. `wound-chart.json` is a 20×20 array copied from v2 §2.3 with blanks as `null`. Glossary: one entry per v2 §6.1 weapon type, §6.2 weapon rule, §7 USR and §4.2 unit size class, `match` = lower-case name stem (`"sustained"`, `"anti"`, `"lethal"`, `"feel no pain"`, `"large blast"` and `"blast"` both present); `id` = the first `match` stem with spaces → `-` (`feel-no-pain`, `large-blast`). `dawn-of-war.json` scoring: Relic `turnMinus1` zeroOnTurn1; Critical Location `dice` `1D6` zeroOnTurn1; Strategic Point `fixed` 1; Mission Ruse (BTL holding) `fixed` 1; First Blood `dice` `1D3`; Kill Point `fixed` 1; Designated Target `dice` `1D3` endOfGame; Tactical Restraint `fixed` 1 endOfGame. `questions.md` lists the six spec gaps, worded as questions for the GM.
- [ ] **Step 2: Failing tests** `rules.test.ts`: `woundTarget(chart,5,4)===5`; `(1,8)===null`; `(20,1)===2`; `(14,20)===10`; `(8,3)===2`; `findGlossary('Sustained 8+')?.id==='sustained'`; `'Anti-Large 2'→'anti'`; `'Lethal (Small) 6+'→'lethal'`; `'Large Blast 1D3'→'large-blast'`; `'Blast'→'blast'`; `'Devastating (SV>6+, 6+)'→'devastating'`; `'Feel No Pain 5+'→'feel-no-pain'`; `findGlossary('Gibberish')===undefined`; `scoreButton(relic,1)===0`, `(relic,4)===3`, `(crit,1,5)===0`, `(crit,2,5)===5`, `(strategic,1)===1`.
- [ ] **Step 3:** Run → FAIL; implement `rules.ts`; run → PASS. `npm test` keeps `validateCodex(real) === []`.
- [ ] **Step 4:** Commit `"core rules, glossary, wound chart, mission data"`.

### Task 4: Weapons and the 40 Astartes datasheets

Good candidate to hand to local Qwen after Step 2 (many files, checked by one command). Claude reviews the diff.

**Files:**
- Create: `tools/convert_ods.py` (stdlib only; reads the `.ods` files, writes draft JSON), `data/weapons.json`, `data/units/<slug>.json` ×40, `src/lib/data/units.test.ts`, `src/lib/data/known-gaps.json`

**Interfaces:**
- Consumes: `Datasheet`, `Weapon` types; `loadCodex()`.
- Produces: `resolveWeapon(name: string, weapons: Weapon[]): { weapon: Weapon; twinLinked: boolean } | undefined` in `src/lib/data/weapons.ts` (case-insensitive; matches `name` or `aliases`; strips leading `Twin-Linked `/`TL ` and sets `twinLinked`).
- Slugs: lower-case, spaces → `-` (`tactical-astartes`, `land-raider`, `astartes-captain`).

- [ ] **Step 1:** `convert_ods.py <ods_root> <repo>/data`: weapon sheet → `weapons.json` (multi-profile weapons like Missile Launcher, Cyclone, Conversion Beamer, Whirlwind, Typhoon, Servo Harness use `profiles`); each datasheet → stat rows (`No` "4-9" → min 4 max 9; "1" → 1/1; "1-0" → 1/1 base; "0-1" → 0/1 with `variantOf` = the base row), header role/OS/Pt/Limit, equipment lines per profile, option lines (trailing cost column → `costNote`), abilities, Other/Additional Wargear (→ `upgrades` with cost; `5/ea` → per model), keywords and named lists. Lines it cannot classify go to `unclear` for hand review.
- [ ] **Step 2: Failing tests** `units.test.ts`:
  - 40 unit files load; `validateCodex` errors `[]`.
  - Header-points invariant: for every sheet, Σ(min × pts) over non-variant rows equals the sheet's header Pt (store header as `headerPts` in a test fixture map generated by the converter at `src/lib/data/header-pts.json`). E.g. tactical-astartes 4×18+1×20 = 92; land-raider 245; astartes-captain 60.
  - Every default equipment item resolves via `resolveWeapon` or is listed in `known-gaps.json` (`{"unresolved": [...]}` with a reason each).
  - Every name in every `lists` entry resolves or is in `known-gaps.json`.
  - Typos fixed via `aliases`, not by editing source text: `resolveWeapon('Elmininator Warhammer')` → Eliminator Warhammer; `'Multi-Melta'` → Multimelta; `'Twin-Linked Heavy Bolter'` → Heavy Bolter with `twinLinked: true`.
- [ ] **Step 3:** Run → FAIL. Run converter, hand-fix drafts until PASS. Librarian: two ML2/ML3 cost pairs → upgrades `appliesTo` base profile (17/40) and Terminator variants (22/50), `mastery` 2/3; empty Librarian Powers list → `unclear`. Every `unclear` entry is either resolved or kept (it renders an "Unclear in source" badge).
- [ ] **Step 4:** Commit `"astartes weapons and datasheets"`. Update README Editing table (`data/units/*.json`, `data/weapons.json`).

### Task 5: Points and Force Organization

**Files:**
- Create: `src/lib/domain/army.ts`, `src/lib/domain/points.ts`, `src/lib/domain/forceOrg.ts`, `src/lib/domain/points.test.ts`, `src/lib/domain/forceOrg.test.ts`

**Interfaces:**
- Produces (`army.ts`):
  ```ts
  interface ModelGroup { profile:string; count:number; loadout:Item[] }       // loadout is per model
  interface ArmyUnit { uid:string; sheetId:string; sheetSnapshot:Datasheet; label?:string; groups:ModelGroup[];
    upgrades:{ upgradeId:string; count:number }[]; statOverrides:Record<string, Partial<Stats>>;
    weaponOverrides:Record<string, Partial<WeaponProfile>>; pointsOverride:number|null; dedicatedTo:string|null }
  interface Army { schema:1; id:string; name:string; chapterTactics:string[]; units:ArmyUnit[]; updatedAt:number }
  newArmy(name:string): Army
  addUnit(army:Army, sheet:Datasheet): Army            // min-size groups with default loadouts; uid via crypto.randomUUID
  resolveSheet(unit:ArmyUnit, codex:Codex): { sheet:Datasheet; missing:boolean }   // codex.units[sheetId] ?? snapshot
  splitGroup(unit:ArmyUnit, groupIdx:number, n:number): ArmyUnit   // moves n models into a new group with the same loadout
  customSheet(name:string, role:Role): Datasheet        // blank one-model sheet, id 'custom:<uuid>'
  ```
- Produces (`points.ts`): `weaponCost(name:string, codex:Codex): number|null`; `unitPoints(unit:ArmyUnit, codex:Codex): { total:number; computed:number; lines:{label:string; pts:number}[]; unresolved:string[] }` (`total = pointsOverride ?? computed`); `armyPoints(army:Army, codex:Codex): number`.
- Produces (`forceOrg.ts`): `interface FoWarning { rule:'special-vs-battleline'|'advanced-vs-battleline'|'hq-ratio'|'command-ratio'|'command-points'|'duplicates'|'limit'|'chapter-tactics'; message:string }`; `effectiveRole(sheet:Datasheet, army:Army): Role`; `checkForceOrg(army:Army, codex:Codex): FoWarning[]`.

Rules: computed = Σ groups count × (profile.pts + loadoutCost(group) − loadoutCost(default for profile)) + Σ upgrades cost × (per 'model' ? count : 1). Default loadout for a variant = `equipment[variant]`. Units with `dedicatedTo` are not counted for force-org unit counts but their points count. Chapter Tactics: ≤ 3 sheets, not `land-raider`; promotes SPC→BTL, ADV→SPC.

- [ ] **Step 1: Failing tests** `points.test.ts` (against real codex):
  - Tactical default → 92. Split 1 model, swap its Boltgun → Plasma Gun → 97.
  - Land Raider: TL Heavy Bolter → TL Lascannon → 245 + (18 − 15) = 248.
  - Captain → Tartaros Captain variant (default Power Fist + Storm Bolter) → 95; base Captain + Artificer upgrade → 78.
  - Swap to a weapon with no `tlCost` but twin-linked → floor(1.5 × cost) used.
  - `pointsOverride: 50` → total 50, computed unchanged.
  - Unknown weapon name in loadout → listed in `unresolved`, costs 0.
  - Review Focus 2: unit whose `sheetId` is absent from codex → `resolveSheet(...).missing === true` and points computed from snapshot.
- [ ] **Step 2:** `forceOrg.test.ts`: 1 HQ + 1 BTL → `hq-ratio`; 2 SPC + 1 BTL → `special-vs-battleline`; 1 ADV + 1 BTL → `advanced-vs-battleline`; Command unit 30% of points → `command-points` with message containing `"30%"` and `"25%"`; 7× tactical → `duplicates`; 4× any SPC → `duplicates`; 2 captains → `limit`; chapter tactics promoting a SPC sheet makes `special-vs-battleline` disappear; chapter tactics with `land-raider` → `chapter-tactics`; dedicated Rhino attached to a Tactical does not count as a BTL unit; a legal list → `[]`.
- [ ] **Step 3:** Run → FAIL; implement; run → PASS. Commit `"points and force org"`.

### Task 6: Battle logic

**Files:**
- Create: `src/lib/domain/battle.ts`, `src/lib/domain/phases.ts`, `src/lib/domain/battle.test.ts`

**Interfaces:**
- Produces (`phases.ts`): `type PhaseId = 'priority'|'leader'|'movement'|'charge'|'command'|'shooting'|'combat'|'reinforcement'|'resolution'`; `PHASES: { id:PhaseId; name:string; stat:'ld'|'cmd'|'int'|null; order:'asc'|'desc'|null; summary:string }[]` in v2 order (leader ld asc, movement ld asc, charge int asc, command cmd asc, shooting cmd desc, combat int desc). `summary` text is copied from the v2 phase table "Key Actions" column.
- Produces (`battle.ts`):
  ```ts
  interface UnitState { priority:number|null; wounds:number[]; rattled:number; broken:number; shattered:boolean;
    suppressionTokens:number; suppressed:number; advanced:boolean; engaged:boolean; regrouping:boolean;
    reserve:boolean; embarked:boolean; destroyed:boolean }
  interface GameState { schema:1; id:string; army:Army; missionId:string|null; turn:number; phase:PhaseId;
    sp:number; spSpent:number; warp:number; vp:number; vpLog:{ turn:number; label:string; pts:number }[];
    units:Record<string, UnitState> }
  newGame(army:Army, codex:Codex, missionId:string|null): GameState   // deep-copies army; turn 1, phase 'priority'
  baseStats(unit:ArmyUnit, profile:string, codex:Codex): Stats         // profile + statOverrides
  effectiveStats(unit:ArmyUnit, profile:string, st:UnitState, codex:Codex): Stats
  effectiveOS(unit:ArmyUnit, st:UnitState, codex:Codex): number
  orderValue(unit:ArmyUnit, st:UnitState, phase:PhaseId, codex:Codex): number|null  // null if no priority or phase has no stat
  adjust(g:GameState, uid:string, field:'rattled'|'broken'|'suppressionTokens'|'suppressed', delta:number, codex:Codex): GameState
  setWound(g:GameState, uid:string, modelIdx:number, value:number, codex:Codex): GameState
  toggle(g:GameState, uid:string, flag:'advanced'|'engaged'|'regrouping'|'reserve'|'embarked'|'destroyed'): GameState
  mastery(unit:ArmyUnit, codex:Codex): number
  advancePhase(g:GameState, codex:Codex): { game:GameState; notes:string[] }
  applyResolution(g:GameState, codex:Codex): { game:GameState; notes:string[] }
  ```
  All functions return new objects (no mutation). Wounds array: one entry per model across groups, in group order, starting at effective W.

- [ ] **Step 1: Failing tests** `battle.test.ts`:
  - Tactical (SR 4, CR 4, M 4, OS 5) with broken 2 → SR 6, CR 6, OS 3; with suppressed 1 → M 3, SR 5, CR 5; broken 1 + suppressed 1 → SR 6.
  - `adjust` broken up to the unit's Ld (6) sets `shattered: true`; reducing broken afterwards keeps `shattered` and penalty = broken + 1.
  - `adjust` never takes a counter below 0. M and OS never below 0.
  - `orderValue` leader phase, priority 7, Ld 6 → 13; shooting uses Cmd; priority null → null. Uses the highest value among models with wounds > 0.
  - Review Focus 4: `setWound` clamps to 0..W (W 2 → value 5 stores 2, −1 stores 0); all models 0 → `destroyed`; healing one → not destroyed; a `statOverrides` W of 3 → max 3.
  - `advancePhase` priority→leader adds 1 SP and warp += Σ mastery of alive psykers (Librarian ML2 → +2).
  - Resolution → next turn: turn +1, phase 'priority', every `priority` null, `advanced` and `regrouping` false.
  - `applyResolution`: suppressed 3 → 2; regrouping unit: broken → 0 and suppressed → 0; unit with ability "And They Shall Know No Fear" and broken 2, suppressed 3 → broken 1, suppressed 1; `notes` names each unit changed.
  - Review Focus 3: editing the source `Army` after `newGame` does not change `game.army`.
  - `mastery`: unit without Psyker keyword → 0; Librarian → 1; with ML3 upgrade → 3.
- [ ] **Step 2:** Run → FAIL; implement; run → PASS. Commit `"battle logic"`.

### Task 7: Persistence and army sharing

**Files:**
- Create: `src/lib/storage/persist.svelte.ts`, `src/lib/storage/share.ts`, `src/lib/storage/stores.svelte.ts`, `src/lib/storage/storage.test.ts`

**Interfaces:**
- Produces: `persisted<T>(key:string, initial:T, parse:(raw:unknown)=>T|null): { value:T; error:string|null }` (Svelte 5 `$state` object; writes on change; on read/write failure keeps working in memory and sets `error` to `"Storage unavailable: changes will be lost when the app closes."`); `exportArmy(army:Army): string` → `"THC1:" + base64url(JSON)`; `importArmy(text:string): { ok:true; army:Army } | { ok:false; error:string }` (accepts a code or raw JSON; assigns new `id` and unit `uid`s; zod-validates); stores `armies` (key `thc.armies`), `games` (`thc.games`), `settings` (`thc.settings`).

- [ ] **Step 1: Failing tests:** export→import round-trip deep-equals except new ids; `importArmy('THC1:garbage')` → `ok:false` with error `"That code is not a valid army."`; a JSON army missing `units` → `ok:false`; Review Focus 5: with a `localStorage` stub whose `setItem` throws, `persisted` still updates `value` and sets `error`; with `getItem` throwing, returns `initial`; stored data failing `parse` → `initial`, original kept under `<key>.corrupt`.
- [ ] **Step 2:** Run → FAIL; implement; run → PASS. Commit `"persistence and sharing"`.

### Task 8: Visual system and app shell

Use the `impeccable` skill for this task.

**Files:**
- Create: `src/styles/tokens.css`, `src/styles/base.css`, `src/lib/ui/TabBar.svelte`, `src/lib/ui/Header.svelte`, `src/lib/ui/Badge.svelte`, `src/lib/ui/Stepper.svelte` (− value +, 44 px buttons), `src/lib/ui/Sheet.svelte` (bottom sheet/popover), `public/icons/*` (final icons)
- Modify: `src/App.svelte`

Direction: dark iron/near-black ground, parchment cards for rules text, bone-white type, deep red and tarnished gold accents; gothic serif display for headings, highly legible text face for body, tabular numerals for stats. Open-licence fonts via @fontsource only. Original iconography (no GW marks). Icon: an original sigil.

- [ ] **Step 1:** Build tokens, shell, shared components; run `npm run dev` and capture Playwright screenshots at 390×844 and 360×800 of each tab; check contrast ≥ 4.5:1 for body text.
- [ ] **Step 2:** `npm run check && npm test` pass. Commit `"visual system and shell"`.

### Task 9: Codex tab

**Files:**
- Create: `src/routes/codex/CodexHome.svelte`, `RulesChapter.svelte`, `UnitSheet.svelte`, `WeaponList.svelte`, `WoundChart.svelte`, `Questions.svelte`, `src/lib/ui/RichText.svelte` (Markdown via `marked`, auto-links glossary terms), `src/lib/ui/AbilityChip.svelte`, `src/lib/domain/search.ts`, `src/lib/domain/search.test.ts`

**Interfaces:**
- Produces: `interface SearchHit { kind:'rule'|'glossary'|'unit'|'weapon'|'stratagem'; id:string; title:string; snippet:string; href:string }`; `buildIndex(codex:Codex): SearchIndex`; `search(index:SearchIndex, query:string, limit?:number): SearchHit[]` (all terms must match title or body, case-insensitive; title matches rank first; empty query → `[]`).

- [ ] **Step 1: Failing tests** `search.test.ts`: `"wound chart"` → first hit kind `rule` titled "Wound Chart" (or containing it); `"plasma gun"` → a `weapon` hit "Plasma Gun"; `"tactical"` → unit hit; `"overwatch"` → stratagem; `"sustained"` → glossary; `"zzzz"` → `[]`.
- [ ] **Step 2:** Run → FAIL; implement; run → PASS.
- [ ] **Step 3:** UI: search box pinned at top of Codex home; sections list (rules chapters, Units by role, Weapons, Stratagems, Wound Chart, Questions for the GM). Unit sheet shows stat table, equipment, options, upgrades, abilities, keywords, lists; each weapon name opens its profile in `Sheet`; each ability (from weapon `abilities`) is an `AbilityChip` opening `findGlossary` text; `unclear` entries render `Badge "Unclear in source"` linking to Questions. Wound chart: two steppers S and T (1–20) with the big result, plus the full grid with the chosen row/column highlighted.
- [ ] **Step 4:** Playwright e2e `e2e/codex.spec.ts`: search "plasma gun" shows a hit; open Tactical Astartes shows "92"; wound chart S5 T4 shows "5+". Run `npm run build && npm run e2e` → PASS. Commit `"codex tab"`.

### Task 10: Muster tab

**Files:**
- Create: `src/routes/muster/ArmyList.svelte`, `ArmyEditor.svelte`, `UnitPicker.svelte`, `UnitEditor.svelte`, `LoadoutEditor.svelte`, `ForceOrgPanel.svelte`, `CustomUnitForm.svelte`

Behaviour: army list (create, rename, duplicate, delete with confirm, share code); army editor shows total points prominently, force-org warnings panel, units grouped by effective role; unit picker by role with points. Unit editor: model groups with count steppers (within min/max, warn outside), "split off N models" to give some models different gear, loadout editor per group (swap a weapon: picker shows the sheet's named lists first, then all weapons; option lines shown above as guidance), upgrades toggles/counts, dedicated transport attach (from `dedicatedTransports`), stat and weapon override fields (overridden values styled as GM changes with a reset), points override. "Custom unit" creates `customSheet` and opens a full stat/weapon editor. Missing-from-codex units show the badge "No longer in the codex".

- [ ] **Step 1:** Implement against Task 5 interfaces; `npm run check` clean.
- [ ] **Step 2:** e2e `e2e/muster.spec.ts`: new army → add Tactical Astartes → total 92 → split 1 model, swap Boltgun for Plasma Gun → 97 → add second HQ captain → a `limit` warning visible → reload page → army still there. PASS. Commit `"muster tab"`.

### Task 11: Battle tab

**Files:**
- Create: `src/routes/battle/GameList.svelte`, `NewGame.svelte`, `BattleBoard.svelte`, `UnitCard.svelte`, `PhaseBar.svelte`, `ScorePanel.svelte`

Behaviour: start a game from an army (+ optional mission). Top bar: turn, phase name and summary, Next Phase button (shows `notes` from `advancePhase` as a toast), SP (+/−, spending increments `spSpent`), Warp, VP. Unit cards sorted by `orderValue` for the current phase in that phase's direction (unrolled last); each card: name, Priority (tap to enter 1–10 or roll), effective stat line with changed values highlighted, wound pips per model (tap to remove a wound, long-press to restore), steppers for Rattled, Broken (Shattered badge), Suppression tokens, Suppressed, flag toggles. Destroyed units collapse to the bottom. Score panel: mission scoring buttons (`dice` kinds ask for the rolled value), VP log with undo of last entry. Penalty direction shows the "Unclear in source" badge once in the stat legend.

- [ ] **Step 1:** Implement against Task 6 interfaces; `npm run check` clean.
- [ ] **Step 2:** e2e `e2e/battle.spec.ts`: from the Task 10 army start a game → set Priority 7 on Tactical → leader phase order shows 13 → add 1 Broken → SR shows 5+ → remove all wounds → unit marked Destroyed → Next Phase from priority to leader adds 1 SP. PASS. Commit `"battle tab"`.

### Task 12: Settings, offline check, release

**Files:**
- Create: `src/routes/settings/Settings.svelte`, `e2e/offline.spec.ts`
- Modify: `README.md`

Settings: import army (paste code or pick file), export all data as a backup file, restore backup, storage warning display, app version (git short SHA injected at build via `define`), link to Questions for the GM, "how to install" instructions.

- [ ] **Step 1:** e2e `offline.spec.ts`: load the built app (`vite preview`), wait for service worker ready, set context offline, reload → Codex renders and search works.
- [ ] **Step 2:** `npm run check && npm test && npm run build && npm run e2e` all PASS. Push; `gh run watch` success; open `https://qwertymo1.github.io/tinyhammer-codex/` with Playwright at 390×844, screenshot each tab for the owner.
- [ ] **Step 3:** README final: install steps, how to edit each data file in GitHub's web editor, how a change reaches phones (push → ~1 min → reopen app). Commit `"settings, offline, release docs"` and push.
