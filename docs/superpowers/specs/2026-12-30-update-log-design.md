# Update log and automatic army updates

Owner-approved in conversation 2026-12-30.

**Why:** nobody should turn up to game night on old points or rules, or rebuild an army because a
datasheet changed.

## What players get

- After an update the app opens on **What changed**: every update since the last one they
  acknowledged, newest first, with what it did to their own armies on top. Tabs are locked until
  **Got it**. It is checked on every open, because an update can install without Reload being tapped.
  It never appears while the app is running, so it cannot interrupt a turn.
- A first install skips it. A phone that used the app before the log existed sees the last update
  before the log, and the log itself.
- **Settings > Update log** shows all entries at any time.
- Saved armies follow the new datasheets on their own. What cannot be settled safely is left as
  built and marked **Needs a decision**, with the choices and their points on the unit's page.

## Automatic or a decision

Each unit already stores the datasheet it was last saved against, so old and new can be compared.

| Change | What happens |
|---|---|
| Stats, model points, weapon costs, rules text | Already live |
| Item added to or dropped from the standard gear | Added / removed |
| Item bought through a removed "take" line that now fits the slot of new standard gear | Moved into that slot |
| Option premium or x2 changed | Repriced |
| A model type renamed (one gone, one new), an upgrade with a new id | Renamed |
| A pick that was allowed and no longer is | Decision |
| A model type or upgrade the unit uses is gone | Decision |
| Unit size limits moved past the unit | Decision |
| A codex value changed under a GM change (stat or points) | Decision |
| Dedicated transport no longer offered | Decision |

A pick that never matched an option line is left alone: the app guides and does not enforce.
On the first open of this version every unit is also checked once against the pre-12.26 and pre-12.20
gear and options (`before-log.json`), because units edited since then look current but are not.

Games in progress keep the wargear they started with. Imported and restored armies are updated too.

## Approaches considered

- Rebuild units from the new sheet: simple, loses players' choices. Rejected.
- Hand-written migration per update: exact, but the automatic GM-notes task would have to write code.
- **Compare old and new datasheet (chosen):** works for every future update with no extra work.

## Keeping the log honest

`data/updates.json` holds the entries. `npm run check:log` fails, and so does the deploy, when
rules data changed after the last commit that touched the log. No server exists, so nobody can see
who acknowledged.
