# Tinyhammer Codex

- A push to `main` goes live on every player's phone. README.md explains the data files.
- **Every update players would notice gets an entry at the top of `data/updates.json`**, in the same
  commit: rules changes always (`npm run check:log` enforces it), and visible app changes too. Plain
  words, old value → new value. Players must acknowledge it before using the app, so leave out
  invisible fixes. Format: README, "The update log".
- Saved armies are migrated by comparing datasheets (`src/lib/domain/migrate.ts`). When a datasheet
  uses new option wording, check that `offers()` there and `src/lib/domain/options.ts` read it.
- This repo is public: no names, emails or Drive links.
