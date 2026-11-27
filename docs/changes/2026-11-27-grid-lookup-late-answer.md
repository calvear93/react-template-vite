---
status: done # planned | in-progress | done | dropped
---

# A late lookup answer never replaces what the grid was told

## Goal

An `EditableGrid` is told what a value is when a suggestion that brings its text is picked
(`lookups.set`). When a row was still asking for that same value, the answer that arrived later
replaced the text, and a failure showed “The lookup failed” over a text that was known. The same
fix as the work template.

## Plan

- [x] `grid-models.spec.ts`: what was told stays after a late answer and after a late failure; a
      value told while it waited its turn is not asked
- [x] `grid-lookup.model.ts`: `ask` drops what arrives for a value that was told meanwhile, and
      `limited` skips one that was told while it waited
- [x] `editable-grid.store.spec.ts`: the selection stays inside the grid after a block wider than
      its columns is pasted and after its last rows are removed

## Decisions

- What was told wins over what arrives · `set` is given by the page for a value it knows, and the
  late answer is for the same value; a failure over a known text is plainly wrong · cancelling the
  request, which a `resolve` of the page may not support
- The selection needs no change in `pasteBlock` nor in `removeRows` · `apply` keeps every selection
  inside the grid (`clampSelection`), which the new spec pins · a `Math.min` in each caller, which
  would say the same rule twice

## Verification

- Gate: `pnpm lint` 0 errors (3 warnings, there before), `pnpm stylelint` clean, `tsc --noEmit`
  clean, `pnpm build:dev` built, `pnpm test:dev --coverage --run` → 150 files, 2,090 tests passed.
- In the work template, before the fix the two new specs of `createLookups` failed; the one of the
  selection passed.

## Not included / assumptions

- Not exercised in a browser: the model has no DOM, and its specs hold the late answer by hand.
