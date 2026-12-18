Frozen copy of `data/` used by the unit tests, so the tests check the app's logic against known
values and a rules edit in `data/` never fails the build. Do not edit it to match `data/`; it is
meant to stay as it is. The live `data/` files are still checked by the build and by
`src/lib/data/validate.test.ts` and `units.test.ts`.
