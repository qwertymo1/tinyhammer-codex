# Product

<!-- impeccable:product-schema 1 -->

Source: the owner-approved design spec (`docs/superpowers/specs/2026-12-18-tinyhammer-codex-design.md`,
approved 2026-12-18). Everything below is taken from it or from the owner's answers in that session.

## Platform

web

## Users

A group of 3–6 friends who play a homebrew 40k-style tabletop wargame ("Tinyhammer") written by one
of them, who also acts as GM. Every player fields Legiones Astartes. Today only the GM knows the
rules, so games stall while players ask him. Each player uses their own phone, at the game table,
often one-handed and in mixed light, during their turn.

## Product Purpose

Put the whole ruleset, the Astartes roster and the bookkeeping of a game on every player's phone, so
each player can look up a rule, build a points-correct army and track their own units without asking
the GM. Success: on game night players answer their own rules questions from the app, arrive with a
legal army built in it, and track wounds, tokens and markers on it instead of paper.

## Positioning

The only reference for this ruleset: it carries the GM's own homebrew rules, wound chart, datasheets
and points exactly as written, marks every place the source is unclear instead of guessing, and lets
the GM's on-the-fly changes be entered as visible overrides.

## Operating Context

- Mid-game lookups between activations; army building before game night; tracking during play.
- Game turn has 9 phases (Priority, Leader, Movement, Charge, Command, Shooting, Combat,
  Reinforcement, Resolution); activation order comes from stat + D10 Priority.
- Each phone holds its own armies and games; no sync, accounts or server.
- The rules are a playtest copy that changes; the GM or owner edits data files on GitHub.

## Capabilities and Constraints

- Four areas: Codex (rules reference + search + wound chart), Muster (army builder with points and
  force-organization warnings, GM overrides, custom units), Battle (unit list, a page per unit
  with its weapons and the rolls they need, saved Undo, no phase stepping), Settings (import/export).
- Installable PWA, fully offline after first load, iOS Safari and Android Chrome.
- Public GitHub repo, deployed with GitHub Pages.
- Rules never invented: unclear source text is shown with an "Unclear in source" mark linked to a
  Questions for the GM page.
- Force-org rules warn, never block; wargear options guide, never enforce.

## Brand Commitments

- Name: "Tinyhammer Codex". The name must not contain "Warhammer".
- Look must feel right for the grimdark 40k universe, but uses no Games Workshop logos, art, fonts
  or trade dress.

## Evidence on Hand

The friend's rule files (Core Rulebook v2, 36 Astartes datasheets, weapons sheet, missions), now in
`data/`. No testimonials, users or metrics exist; none may be invented.

## Product Principles

1. The rules as written, never improved on silently.
2. One tap during a game: tracking must never slow a turn down.
3. The GM's word wins: anything can be overridden, and overrides stay visible.
4. Works with no signal, on any phone at the table.

## Accessibility & Inclusion

Mixed light at a game table: body text contrast at least 4.5:1, touch targets at least 44 px.
