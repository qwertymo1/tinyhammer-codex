# Tinyhammer Codex

A phone app for Tinyhammer games: the full rules, the Legiones Astartes roster, an army builder
with points and force-organization checks, and a battle tracker for wounds, tokens and markers.

Open it at **https://qwertymo1.github.io/tinyhammer-codex/**

## Install it on your phone

- **iPhone:** open the link in Safari, tap Share, then **Add to Home Screen**.
- **Android:** open the link in Chrome, tap the menu, then **Install app** (or **Add to Home screen**).

Once installed it works with no signal. It picks up rule changes the next time you open it online.

Your armies and games are saved on your own phone only. Use **Settings > Export** to back them up
or move them to another phone.

## Editing the rules

Everything the app shows comes from the files in `data/`. Edit a file on GitHub (open it, click
the pencil, then **Commit changes**) and the app rebuilds itself in about a minute. If an edit
breaks a file, the build fails, the live app stays as it was, and the failed run on the
**Actions** tab names the file and the field that is wrong.

<!-- The table of which file holds what is filled in as the data lands. -->

## Development

```
npm install
npm run dev      # local dev server
npm test         # unit tests
npm run check    # type check
npm run build    # production build
npm run e2e      # browser tests (after a build)
```
