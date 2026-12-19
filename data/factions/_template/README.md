# Adding a new army

1. Copy this whole `_template` folder and rename the copy to the army's id, for example `orks`
   (lower-case letters, digits and dashes; no leading `_`).
2. In `faction.json`, set `id` to the same name as the folder and `name` to how it should show
   in the app, for example `"Orks"`.
3. Put one file per datasheet in `units/` (see `units/example-unit.json`), the army's weapons in
   `weapons.json`, any army-only stratagems in `stratagems.json` and army rules in `rules/`.
4. Delete the example unit and weapon. Commit: the build checks every file and names any mistake.

Shared rules, missions, the wound chart and shared weapons (like the Close Combat Weapon) live in
`data/core/` and are used by every army. Folders starting with `_` (like this one) are ignored.
